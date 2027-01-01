"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { defaultChoice, img, missing, priceOf, rupees } from "@/lib/data";
import { useCatalogue } from "./catalogue";
import { Masonry } from "./masonry";
import { RequestForm } from "./request-form";
import { useShop } from "./shop";
import { StoryPhoto, StoryRing } from "./story-photo";
import { Icon, initials, OptionPicker, PieceCard, SaveButton, Stepper } from "./ui";

export function PieceView({ slug }: { slug: string }) {
  const { getPiece, getStore, storePieces, tone } = useCatalogue();
  const router = useRouter();
  const piece = getPiece(slug)!;
  const store = getStore(piece.store)!;
  const { add } = useShop();
  const [choice, setChoice] = useState(() => defaultChoice(piece));
  const [qty, setQty] = useState(1);
  const need = missing(piece, choice);
  const more = storePieces(store.slug).filter((p) => p.slug !== slug);
  const other = more.find((p) => p.image !== piece.image && p.image !== store.cover) ?? more.find((p) => p.image !== piece.image);
  return (
    <main className="wrap page">
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Market</Link><span>/</span><Link href={`/stores/${store.slug}`}>{store.name}</Link><span>/</span><span aria-current="page">{piece.name}</span></nav>
      <div className="piece">
        <div className="piece-shot"><img src={img(piece.image)} alt={piece.alt} /></div>
        <div className="piece-info">
          <div className="piece-name">
            <h1 className="big">{piece.name}</h1>
            <div className="byline"><StoryPhoto store={store} /><Link href={`/stores/${store.slug}`}>by <b>{store.maker}</b></Link></div>
          </div>
          <p className="price">{piece.personalised && <small>Starting from </small>}{rupees(priceOf(piece, choice))}</p>
          <p className="lead">{piece.about}</p>
          <OptionPicker piece={piece} choice={choice} onChange={setChoice} id="piece" />
          {piece.personalised ? (
            <>
              <div className="panel maker">
                <p><b>{store.maker} makes this for you, in about {piece.days} days.</b></p>
                <RequestForm store={store} piece={piece} choice={choice} />
              </div>
              <div className="buy"><SaveButton piece={piece} label /></div>
            </>
          ) : (
            <>
              {store.closed ? <p className="muted">{store.name} isn’t taking orders yet.</p> : (
                <div className="buy">
                  <Stepper qty={qty} onChange={(n) => setQty(Math.min(99, Math.max(1, n)))} name={piece.name} />
                  <button type="button" className="btn line grow" disabled={!!need} onClick={() => { add(slug, choice, qty); setQty(1); }}>{need ? `Choose a ${need}` : "Add to bag"}</button>
                  <button type="button" className="btn solid grow" disabled={!!need} onClick={() => { add(slug, choice, qty); router.push("/bag"); }}>Buy now</button>
                </div>
              )}
              <div className="buy"><SaveButton piece={piece} label /></div>
              <div className="panel maker">
                <p><b>{store.maker} makes this in about {piece.days} days.</b><br />Want it another way? Ask before you order.</p>
                <Link href={`/messages?store=${store.slug}&piece=${slug}`} className="btn line"><Icon name="chat" />Ask for changes</Link>
              </div>
            </>
          )}
        </div>
        <div className="made-by" data-tone={tone(store.slug)}>
          {/* The same arch as the Artist spotlight: their photo, or their initials in front of their work */}
          <StoryRing store={store} className="arch"><span className="portrait"><img src={img(store.photo ?? store.cover)} alt="" data-work={!store.photo} />{!store.photo && <span aria-hidden="true">{initials(store)}</span>}</span></StoryRing>
          <span className="made-by-text"><small>Made by</small><b>{store.maker}</b><span>{store.about || store.does}</span><Link href={`/stores/${store.slug}`} aria-label={`Visit ${store.maker}’s store`}>Visit store<Icon name="right" /></Link></span>
          {other && <img className="made-by-work" src={img(other.image)} alt="" />}
        </div>
      </div>
      {more.length > 0 && <section className="more"><h2>More from <Link href={`/stores/${store.slug}`}>{store.name}</Link></h2><Masonry>{more.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry></section>}
    </main>
  );
}
