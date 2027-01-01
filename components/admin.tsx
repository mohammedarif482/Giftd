"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { call, db, rows } from "@/lib/supabase";
import { requestColumns, requestWords, storeWords, when, type Profile, type RequestRow, type StoreRow, type StoreStatus } from "@/lib/types";
import { useRefreshShop } from "@/lib/use-refresh-shop";
import { useLive, useRows } from "@/lib/use-rows";
import { Gate, useAuth } from "./auth";
import { Dialog } from "./dialog";
import { Inbox } from "./inbox";
import { OrderList } from "./orders";
import { monthTiles, Overview, Portal } from "./portal";
import { useAct } from "./shop";
import { Icon } from "./ui";

/** Everything under /admin. This only hides the pages: the database itself refuses anyone who isn't an admin. */
export function AdminPortal({ children }: { children: ReactNode }) {
  const { admin } = useAuth();
  const links = admin ? [
    { href: "/admin", name: "Overview", icon: "overview" as const }, { href: "/admin/stores", name: "Stores", icon: "store" as const }, { href: "/admin/pieces", name: "Pieces", icon: "gift" as const },
    { href: "/admin/orders", name: "Orders", icon: "orders" as const }, { href: "/admin/requests", name: "Requests", icon: "chat" as const }, { href: "/admin/highlights", name: "Highlights", icon: "photo" as const }, { href: "/admin/people", name: "People", icon: "people" as const },
  ] : [];
  return <Portal name="Giftd admin" links={links}><Gate why="This part is for the people who run Giftd.">{admin ? children : <div className="empty"><Icon name="admin" /><h1 className="big">This account isn’t an admin</h1><p>Sign in with the one that is, or go back to the shop.</p><Link href="/" className="btn solid go">Go to the shop</Link></div>}</Gate></Portal>;
}

export const AdminOverview = () => <Overview tiles={(s) => [
  { title: "Needs you", tiles: [{ name: "Stores to approve", value: s.pending_stores!, href: "/admin/stores", hot: s.pending_stores! > 0 }] },
  { title: "Last 30 days", tiles: monthTiles(s, "/admin/orders") },
  { title: "Orders now", tiles: [{ name: "Waiting for the maker", value: s.new_orders, href: "/admin/orders" }, { name: "Being made", value: s.making, href: "/admin/orders" }] },
  { title: "Requests now", tiles: [{ name: "Not answered yet", value: s.new_requests, href: "/admin/requests?show=requested" }, { name: "In discussion", value: s.discussing, href: "/admin/requests?show=discussing" }, { name: "Quote sent", value: s.quoted, href: "/admin/requests?show=quoted" }] },
  { title: "Giftd", tiles: [{ name: "Live stores", value: s.live_stores!, href: "/admin/stores" }, { name: "Pieces on sale", value: s.live_pieces, href: "/admin/pieces" }, { name: "People", value: s.people!, href: "/admin/people" }] },
]} />;

type StoreWithOwner = StoreRow & { profiles: Pick<Profile, "name" | "email" | "phone"> | null };
const review: Record<"live" | "rejected" | "paused", { title: string; text: string; yes: string; note?: boolean }> = {
  live: { title: "Put this store live?", text: "Its pieces go on sale straight away.", yes: "Put live" },
  rejected: { title: "Turn this application down?", text: "The maker sees your note and can apply again.", yes: "Turn down", note: true },
  paused: { title: "Pause this store?", text: "Buyers stop seeing it. Open orders and requests can still be finished.", yes: "Pause", note: true },
};

function StoreItem({ store, onChange }: { store: StoreWithOwner; onChange: () => Promise<unknown> }) {
  const refreshShop = useRefreshShop();
  const { busy, error, act } = useAct();
  const [asking, setAsking] = useState<keyof typeof review | "owner" | null>(null);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") ?? "");
    const ok = await act(async () => {
      if (asking === "owner") await call("assign_store", { p_store: store.id, p_contact: text });
      else await call("review_store", { p_store: store.id, p_status: asking, p_note: text });
      await Promise.all([onChange(), refreshShop()]);
    }, `${store.name} is updated`);
    if (ok) setAsking(null);
  };
  const moves: Record<StoreStatus, (keyof typeof review)[]> = { pending: ["live", "rejected"], live: ["paused"], paused: ["live"], rejected: ["live"] };
  const words = { live: store.status === "pending" ? "Approve" : "Put live", rejected: "Turn down", paused: "Pause" };
  const owner = store.profiles, step = asking && asking !== "owner" ? review[asking] : null;
  return (
    <article className="panel store-item">
      <header><div><h2>{store.status === "live" ? <Link href={`/stores/${store.slug}`}>{store.name}</Link> : store.name}</h2><p className="muted">{store.maker}, {store.does}</p></div><span className="status" data-status={store.status}>{storeWords[store.status]}</span></header>
      <p>{store.about}</p>
      <p className="muted">{owner ? <>Belongs to {[owner.name, owner.email, owner.phone].filter(Boolean).join(", ")}.</> : "No account yet, so it can’t take orders or requests."} Added {when(store.created_at)}.{store.review_note && ` Your note: ${store.review_note}`}</p>
      <div className="btns">
        {moves[store.status].map((m) => <button type="button" key={m} className={m === "live" ? "btn solid go" : "btn line"} onClick={() => setAsking(m)}>{words[m]}</button>)}
        <button type="button" className="btn line" onClick={() => setAsking("owner")}>{owner ? "Change account" : "Give to an account"}</button>
      </div>
      {asking && (
        <Dialog title={step?.title ?? `Who runs ${store.name}?`} onClose={() => setAsking(null)}>
          <p>{step?.text ?? "The email or mobile number they sign in with. They need to have signed in once. The store’s past chats and orders, with buyers’ addresses, go to them too. Leave it empty to take the store back."}</p>
          <form className="form" onSubmit={submit}>
            {(!step || step.note) && <label>{step ? "Note to the maker" : "Email or mobile number"}<input name="text" maxLength={300} /></label>}
            {error && <p className="error" role="alert">{error}</p>}
            <div className="btns"><button type="button" className="btn line grow" onClick={() => setAsking(null)}>Go back</button><button className="btn solid go grow" disabled={busy}>{step?.yes ?? "Save"}</button></div>
          </form>
        </Dialog>
      )}
    </article>
  );
}
export function AdminStores() {
  const { data, error, reload } = useRows("admin-stores", () => rows<StoreWithOwner[]>(db().from("stores").select("*, profiles(name, email, phone)").order("created_at", { ascending: false }).limit(1000)));
  const order: StoreStatus[] = ["pending", "live", "paused", "rejected"];
  return (
    <>
      <h1 className="big">Stores</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data?.length === 0 && <div className="empty"><Icon name="store" /><h2>No stores yet</h2><p>Applications show here.</p></div>}
      {order.map((status) => { const group = data?.filter((s) => s.status === status) ?? []; return group.length > 0 && <section key={status} className="group"><h2>{storeWords[status]} <small>{group.length}</small></h2><div className="orders">{group.map((s) => <StoreItem key={s.id} store={s} onChange={reload} />)}</div></section>; })}
    </>
  );
}

export const AdminOrders = () => <><h1 className="big">Orders</h1><OrderList side="admin" /></>;

export function AdminRequests() {
  const params = useSearchParams();
  const openId = params.get("request") ?? "", show = params.get("show") ?? "";
  const { data, error, reload } = useRows(`admin-requests-${show}-${openId}`, async () => {
    const q = db().from("requests").select(requestColumns).order("last_at", { ascending: false }).limit(200);
    const list = await rows<RequestRow[]>(show in requestWords ? q.eq("status", show) : q);
    // A link from an order can point at an older one
    if (!openId || list.some((r) => r.id === openId)) return list;
    return [...(await rows<RequestRow[]>(db().from("requests").select(requestColumns).eq("id", openId))), ...list];
  });
  useLive([{ table: "requests" }], reload);
  return (
    <>
      <h1 className="big">Requests</h1>
      <nav className="pills" aria-label="Show">{[["", "All"], ...Object.entries(requestWords)].map(([id, name]) => <Link key={id} href={id ? `/admin/requests?show=${id}` : "/admin/requests"} aria-current={show === id ? "page" : undefined}>{name}</Link>)}</nav>
      {error && <p className="error" role="alert">{error}</p>}
      {!data ? !error && <div className="wait" aria-busy="true" /> : data.length ? <Inbox list={data} side="admin" base="/admin/requests" openId={openId} onChange={reload} /> : <div className="empty"><Icon name="chat" /><h2>No requests here</h2></div>}
    </>
  );
}

export function AdminPeople() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const { data, error } = useRows(`people-${asked}`, () => {
    const all = db().from("profiles").select("*, stores(name)").order("created_at", { ascending: false }).limit(100);
    // Only what can be in a name, email or number, so the text can't add conditions of its own
    const clean = asked.replace(/[^\p{L}\p{M}\p{N}@.+\- ]/gu, "").trim();
    // stores.owner is unique, so the store comes back as one row
    return rows<(Profile & { stores: { name: string } | null })[]>(clean ? all.or(`name.ilike."*${clean}*",email.ilike."*${clean}*",phone.ilike."*${clean}*"`) : all);
  });
  return (
    <>
      <h1 className="big">People</h1>
      <form className="search small" role="search" onSubmit={(e) => { e.preventDefault(); setAsked(q); }}><Icon name="search" /><input type="text" aria-label="Search people" placeholder="Name, email or number, then Enter" value={q} onChange={(e) => setQ(e.target.value)} /></form>
      {error && <p className="error" role="alert">{error}</p>}
      {!data && !error && <div className="wait" aria-busy="true" />}
      {data && <ul className="list">{data.map((p) => <li key={p.id}><span className="list-main"><b>{p.name || "No name yet"}</b><small>{[p.email, p.phone].filter(Boolean).join(", ")}</small></span>{p.stores && <span className="status">{p.stores.name}</span>}<small className="muted">Joined {when(p.created_at)}</small></li>)}</ul>}
      {data?.length === 0 && <p className="muted">Nobody found.</p>}
      {data?.length === 100 && <p className="muted">Showing the newest 100. Search to find others.</p>}
    </>
  );
}
