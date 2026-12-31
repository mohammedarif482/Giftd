"use client";
import Link from "next/link";
import { useState } from "react";
import { defaultChoice, getPiece, getStore, img, missing, priceOf, rupees, storePieces } from "@/lib/data";
import { Masonry } from "./masonry";
import { useShop } from "./shop";
import { Icon, OptionPicker, PieceCard, SaveButton, Stepper } from "./ui";

export function PieceView({ slug }: { slug: string }) {
  const piece = getPiece(slug)!;
  const store = getStore(piece.store)!;
  const { add } = useShop();
  const [choice, setChoice] = useState(() => defaultChoice(piece));
  const [qty, setQty] = useState(1);
  const need = missing(piece, choice);
  const more = storePieces(store.slug).filter((p) => p.slug !== slug);
  return (
    <main className="wrap page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Market</Link><span>/</span><Link href={`/stores/${store.slug}`}>{store.name}</Link><span>/</span><span aria-current="page">{piece.name}</span></nav>
      <div className="piece">
        <div className="piece-shot"><img src={img(piece.image)} alt={piece.alt} /></div>
        <div className="piece-info">
          <h1 className="big">{piece.name}</h1>
          <p className="price">{rupees(priceOf(piece, choice))}</p>
          <p className="lead">{piece.about}</p>
          <OptionPicker piece={piece} choice={choice} onChange={setChoice} id="piece" />
          <div className="buy">
            <Stepper qty={qty} onChange={(n) => setQty(Math.max(1, n))} name={piece.name} />
            <button type="button" className="btn solid grow" disabled={!!need} onClick={() => { add(slug, choice, qty); setQty(1); }}>{need ? `Choose a ${need}` : "Add to bag"}</button>
            <SaveButton piece={piece} label />
          </div>
          <div className="panel maker">
            <p><b>{store.maker} makes this in about {piece.days} days.</b><br />Want it another way? Ask before you order.</p>
            <Link href={`/messages?store=${store.slug}&piece=${slug}`} className="btn line"><Icon name="chat" />Ask for changes</Link>
          </div>
        </div>
      </div>
      {more.length > 0 && <section className="more"><h2>More from <Link href={`/stores/${store.slug}`}>{store.name}</Link></h2><Masonry>{more.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry></section>}
    </main>
  );
}
