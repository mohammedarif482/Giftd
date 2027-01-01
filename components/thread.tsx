"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { img, rupees } from "@/lib/data";
import { upload } from "@/lib/photo";
import { call, db, rows } from "@/lib/supabase";
import { requestWords, type Message, type Quote, type RequestRow, type RequestStatus } from "@/lib/types";
import { useLive, useRows } from "@/lib/use-rows";
import { unreadFor, useAuth } from "./auth";
import { DeliveryFields, readDelivery } from "./delivery";
import { Confirm, Dialog } from "./dialog";
import { useAct, useShop } from "./shop";
import { Icon } from "./ui";

export type Side = "buyer" | "seller" | "admin";

const steps: RequestStatus[] = ["requested", "discussing", "quoted", "accepted"];
/** Where a request is on its way to an order */
function Steps({ status }: { status: RequestStatus }) {
  if (status === "cancelled") return <p className="status" data-status="cancelled">Cancelled</p>;
  const at = steps.indexOf(status);
  return <ol className="steps" aria-label="Progress">{steps.map((s, i) => <li key={s} data-done={i <= at} aria-current={i === at ? "step" : undefined}>{requestWords[s]}</li>)}</ol>;
}

const quoteWords: Record<Quote["status"], string> = { open: "Waiting for an answer", changes: "Changes asked for", replaced: "Replaced by a newer quote", accepted: "Accepted", declined: "Declined" };
type Doing = "quote" | "accept" | "changes" | "cancel" | null;

function QuoteCard({ quote, side, onDo }: { quote: Quote; side: Side; onDo: (what: Doing) => void }) {
  return (
    <div className="quote" data-status={quote.status} data-side={side === "seller" ? "me" : "them"}>
      <p className="quote-top"><span><Icon name="quote" />Quote {quote.version}</span><small>{quoteWords[quote.status]}</small></p>
      <p className="quote-price">{rupees(quote.price)}</p>
      <p className="quote-details">{quote.details}</p>
      <p className="muted">Made in about {quote.days} {quote.days === 1 ? "day" : "days"}</p>
      {quote.status === "open" && side === "buyer" && <>
        <button type="button" className="btn solid wide" onClick={() => onDo("accept")}>Accept quote</button>
        <div className="btns"><button type="button" className="btn line grow" onClick={() => onDo("changes")}>Ask for changes</button><button type="button" className="btn line grow" onClick={() => onDo("cancel")}>Decline</button></div>
      </>}
      {(quote.status === "open" || quote.status === "changes") && side === "seller" && <button type="button" className="btn line wide" onClick={() => onDo("quote")}>Edit and send again</button>}
    </div>
  );
}

function QuoteForm({ request, last, onDone, onClose }: { request: RequestRow; last?: Quote; onDone: () => Promise<unknown>; onClose: () => void }) {
  const { busy, error, act } = useAct();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (await act(async () => { await call("send_quote", { p_request: request.id, p_price: Number(data.get("price")), p_days: Number(data.get("days")), p_details: String(data.get("details")) }); await onDone(); })) onClose();
  };
  const chosen = Object.entries(request.choice).map(([k, v]) => `${k}: ${v}`).join("\n");
  return (
    <Dialog title={last ? "Send an updated quote" : "Send a quote"} onClose={onClose}>
      <p>{last ? `This replaces quote ${last.version}. ` : ""}{request.buyer_name} can accept it, ask for changes or decline.</p>
      <form className="form" onSubmit={submit}>
        <label>Total price in rupees, with delivery<input name="price" type="number" required min={1} max={10000000} step={1} inputMode="numeric" defaultValue={last?.price} /></label>
        <label>Days to make<input name="days" type="number" required min={1} max={365} step={1} inputMode="numeric" defaultValue={last?.days} /></label>
        <label>What you agreed<textarea name="details" required minLength={5} maxLength={2000} rows={6} placeholder="Size, colours, names or words, how many, anything else you settled" defaultValue={last?.details ?? [request.title, chosen].filter(Boolean).join("\n")} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="btns"><button type="button" className="btn line grow" onClick={onClose}>Cancel</button><button className="btn solid go grow" disabled={busy}>Send quote</button></div>
      </form>
    </Dialog>
  );
}

function AcceptForm({ quote, onDone, onClose }: { quote: Quote; onDone: () => Promise<unknown>; onClose: () => void }) {
  const { profile } = useAuth();
  const { prefs } = useShop();
  const { busy, error, act } = useAct();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = readDelivery(e.currentTarget);
    if (await act(async () => { await call("accept_quote", { p_quote: quote.id, p_name: d.name, p_phone: d.phone, p_address: d.address, p_pin: d.pin }); await onDone(); }, "Your order is confirmed")) onClose();
  };
  return (
    <Dialog title={`Accept for ${rupees(quote.price)}?`} onClose={onClose}>
      <p>This confirms your order. Nothing is charged here: you and the maker arrange payment between you.</p>
      <form className="form" onSubmit={submit}>
        <DeliveryFields known={prefs.fill ? profile : null} />
        {error && <p className="error" role="alert">{error}</p>}
        <div className="btns"><button type="button" className="btn line grow" onClick={onClose}>Not yet</button><button className="btn solid grow" disabled={busy}>Accept and order</button></div>
      </form>
    </Dialog>
  );
}

function ChangesForm({ quote, onDone, onClose }: { quote: Quote; onDone: () => Promise<unknown>; onClose: () => void }) {
  const { busy, error, act } = useAct();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = String(new FormData(e.currentTarget).get("body"));
    if (await act(async () => { await call("ask_changes", { p_quote: quote.id, p_body: body }); await onDone(); })) onClose();
  };
  return (
    <Dialog title="Ask for changes" onClose={onClose}>
      <p>The maker will send a new quote. You can’t accept this one after that.</p>
      <form className="form" onSubmit={submit}>
        <label>What should change?<textarea name="body" required maxLength={2000} rows={4} placeholder="The price, the size, the date" /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="btns"><button type="button" className="btn line grow" onClick={onClose}>Cancel</button><button className="btn solid go grow" disabled={busy}>Send</button></div>
      </form>
    </Dialog>
  );
}

// Chat photos are private, so each needs a link that runs out. An hour is plenty, and reloading the conversation makes new ones.
const links = new Map<string, { url: string; until: number }>();
async function photoLinks(paths: string[]) {
  const old = paths.filter((p) => (links.get(p)?.until ?? 0) < Date.now());
  if (old.length) {
    const { data } = await db().storage.from("chat").createSignedUrls(old, 3600);
    data?.forEach((d) => { if (d.path && d.signedUrl) links.set(d.path, { url: d.signedUrl, until: Date.now() + 3000_000 }); });
  }
}

/** One conversation, from either side. An admin can read it but not write. */
export function Thread({ request, side, onChange }: { request: RequestRow; side: Side; onChange: () => Promise<unknown> }) {
  const [doing, setDoing] = useState<Doing>(null);
  // The quote being answered stays the one that was on screen, so a newer one arriving meanwhile is never accepted unseen
  const [answering, setAnswering] = useState<Quote | null>(null);
  const [text, setText] = useState("");
  const { busy, error, act } = useAct();
  const list = useRef<HTMLDivElement>(null);
  const { data, error: failed, reload } = useRows(`thread-${request.id}`, async () => {
    const [messages, quotes] = await Promise.all([
      rows<Message[]>(db().from("messages").select("*").eq("request_id", request.id).order("id", { ascending: false }).limit(300)),
      rows<Quote[]>(db().from("quotes").select("*").eq("request_id", request.id).order("version")),
    ]);
    await photoLinks(messages.flatMap((m) => m.photo ?? []));
    return { messages: messages.reverse(), quotes };
  });
  useLive([{ table: "messages", filter: `request_id=eq.${request.id}` }], reload);
  const done = () => Promise.all([reload(), onChange()]);

  const unread = side !== "admin" && unreadFor(request, side);
  useEffect(() => {
    if (!unread) return;
    const read = () => { if (!document.hidden) void call("mark_read", { p_request: request.id }).then(onChange, () => {}); };
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
    // Again for each new message, not each time the parent renders
  }, [unread, request.id, request.last_at]); // eslint-disable-line

  // Stay at the newest message, also while photos load, unless someone has scrolled up to read
  const pinned = useRef(true);
  const toEnd = () => { const el = list.current; if (el && pinned.current) el.scrollTop = el.scrollHeight; };
  const newest = data?.messages.at(-1)?.id;
  useEffect(() => { pinned.current = true; toEnd(); }, [newest]);

  const quotes = data?.quotes ?? [], last = quotes.at(-1);
  const open = ["requested", "discussing", "quoted"].includes(request.status);
  const maker = request.maker_name;
  const other = side === "buyer" ? maker.split(" ")[0] : request.buyer_name;
  const chosen = Object.entries(request.choice).map(([k, v]) => `${k}: ${v}`).join(", ");

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void act(async () => { await call("send_message", { p_request: request.id, p_body: text }); setText(""); await done(); });
  };
  const sendPhoto = (file?: File) => {
    if (file) void act(async () => { const { path } = await upload("chat", request.id, file); await call("send_message", { p_request: request.id, p_body: "", p_photo: path }); await done(); });
  };
  return (
    <section className="thread" aria-label={`Conversation about ${request.title}`}>
      <div className="thread-top">
        {request.pieces && <img src={img(request.pieces.image)} alt="" />}
        <div>
          <h2>{request.pieces ? <Link href={`/pieces/${request.pieces.slug}`}>{request.title}</Link> : request.title}</h2>
          <p className="muted">{side === "buyer" ? `With ${maker}, ${request.store_name}` : side === "seller" ? `From ${request.buyer_name}` : `${request.buyer_name} and ${maker}`}{chosen && ` · ${chosen}`}</p>
        </div>
        {open && side !== "admin" && <button type="button" className="btn line" onClick={() => setDoing("cancel")}>{side === "buyer" ? "Cancel request" : "Close request"}</button>}
      </div>
      <Steps status={request.status} />
      <div className="msgs" ref={list} role="log" aria-label="Messages" tabIndex={0} onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40; }}>
        {failed && !data && <p className="error" role="alert">{failed}</p>}
        {data?.messages.map((m) => {
          const quote = m.quote_id && quotes.find((q) => q.id === m.quote_id);
          if (quote) return <QuoteCard key={m.id} quote={quote} side={side} onDo={(what) => { setAnswering(quote); setDoing(what); }} />;
          if (m.kind === "event") return <p className="event" key={m.id}>{m.body}</p>;
          const mine = m.sender === (side === "admin" ? "seller" : side);
          const url = m.photo && links.get(m.photo)?.url;
          return (
            <div className="msg" key={m.id} data-side={mine ? "me" : "them"}>
              <span className="sr">{m.sender === "buyer" ? request.buyer_name : maker}: </span>
              {m.photo && (url ? <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt="Photo sent in the chat" onLoad={toEnd} /></a> : "Photo unavailable")}
              {m.body}
            </div>
          );
        })}
      </div>
      {request.status === "accepted" && side !== "admin" && <p className="thread-note"><Icon name="ok" fill />This is an order now. <Link href={side === "buyer" ? "/orders" : "/partner/orders"}>See it in Orders</Link></p>}
      {side === "admin" ? <p className="muted">You can read this conversation, but not write in it.</p> : request.status === "cancelled" ? <p className="muted">This request is closed.</p> : (
        <form onSubmit={send}>
          {side === "seller" && open && <button type="button" className="btn solid go" onClick={() => setDoing("quote")}><Icon name="quote" />{last ? "Send an updated quote" : "Send a quote"}</button>}
          <div>
            <label className="round" title="Send a photo"><Icon name="photo" /><input type="file" accept="image/*" aria-label="Send a photo" disabled={busy} onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <input type="text" aria-label={`Message ${other}`} placeholder={`Message ${other}`} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn solid go" disabled={busy || !text.trim()}>Send</button>
          </div>
          {error && !doing && <p className="error" role="alert">{error}</p>}
          <p className="muted">Giftd’s team can read this chat if something goes wrong.</p>
        </form>
      )}
      {doing === "quote" && <QuoteForm request={request} last={last} onDone={done} onClose={() => setDoing(null)} />}
      {doing === "accept" && answering && <AcceptForm quote={answering} onDone={done} onClose={() => setDoing(null)} />}
      {doing === "changes" && answering && <ChangesForm quote={answering} onDone={done} onClose={() => setDoing(null)} />}
      {doing === "cancel" && <Confirm title={side === "buyer" && request.status === "quoted" ? "Decline this quote?" : side === "buyer" ? "Cancel this request?" : "Close this request?"} text={side === "buyer" && request.status === "quoted" ? "This cancels the whole request. To keep talking, ask for changes instead." : "Nobody will be able to write here after that."} yes={side === "buyer" && request.status === "quoted" ? "Decline" : side === "buyer" ? "Cancel request" : "Close request"} busy={busy} error={error} onClose={() => setDoing(null)}
        onYes={async () => { if (await act(async () => { await call("cancel_request", { p_request: request.id }); await done(); })) setDoing(null); }} />}
    </section>
  );
}
