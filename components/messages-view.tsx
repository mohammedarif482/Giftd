"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { allStores, getPiece, getStore, img } from "@/lib/data";
import { Slider } from "./slider";
import { useShop } from "./shop";
import { MakerPhoto } from "./ui";

export function MessagesView() {
  const { messages, send } = useShop();
  const params = useSearchParams();
  const store = getStore(params.get("store") ?? "") ?? allStores()[0];
  const about = getPiece(params.get("piece") ?? "");
  const [text, setText] = useState("");
  const thread = messages.filter((m) => m.store === store.slug);
  const first = store.maker.split(" ")[0];
  return (
    <main className="wrap page">
      <div className="inbox">
        <aside><h1>Messages</h1><Slider as="nav" aria-label="Makers">
          {allStores().map((s) => {
            const last = messages.filter((m) => m.store === s.slug).at(-1);
            return <Link key={s.slug} href={`/messages?store=${s.slug}`} aria-current={s.slug === store.slug ? "page" : undefined}><MakerPhoto store={s} /><span><b>{s.name}</b><small>{last ? last.text : s.maker}</small></span></Link>;
          })}
        </Slider></aside>
        <section className="thread" aria-label={`Conversation with ${store.maker}`}>
          <h2><MakerPhoto store={store} /><span>{store.maker}, <Link href={`/stores/${store.slug}`}>{store.name}</Link></span></h2>
          <div className="msgs" aria-live="polite">
            {thread.length === 0 && <p className="muted">Tell {first} what you have in mind: who it’s for, the colours, the date you need it.</p>}
            {thread.map((m) => {
              const p = m.piece ? getPiece(m.piece) : undefined;
              return <div className="msg" key={m.at}>{p && <span className="msg-piece"><img src={img(p.image)} alt="" />{p.name}</span>}{m.text}</div>;
            })}
            {thread.length > 0 && <p className="muted end">Saved on this device</p>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; send({ store: store.slug, text: text.trim(), piece: about?.store === store.slug ? about.slug : undefined }); setText(""); }}>
            {about?.store === store.slug && <span className="msg-piece"><img src={img(about.image)} alt="" />About {about.name}</span>}
            <div><input type="text" aria-label={`Message ${first}`} placeholder={`Message ${first}`} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn solid go">Send</button></div>
          </form>
        </section>
      </div>
    </main>
  );
}
