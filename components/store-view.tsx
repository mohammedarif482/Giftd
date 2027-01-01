"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { defaultChoice, img, missing, priceOf, rupees, type Piece } from "@/lib/data";
import { storeStories } from "@/lib/stories";
import { useCatalogue } from "./catalogue";
import { HighlightRow } from "./highlights";
import { Masonry } from "./masonry";
import { Slider } from "./slider";
import { useShop } from "./shop";
import { StoryPhoto } from "./story-photo";
import { BagSummary, Icon, OptionPicker, PieceCard } from "./ui";

function StorePiece({ piece, closed }: { piece: Piece; closed?: boolean }) {
  const { add } = useShop();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(() => defaultChoice(piece));
  const n = piece.options.length;
  const need = missing(piece, choice);
  // Made to order, so it starts with a message from its own page
  if (piece.personalised || closed) return <PieceCard piece={piece} note={piece.section} />;
  return (
    <PieceCard piece={piece} note={piece.section} action={
      <button type="button" className="round" aria-label={n ? `Choose options for ${piece.name}` : `Add ${piece.name} to bag`} aria-expanded={n ? open : undefined} onClick={() => (n ? setOpen(!open) : add(piece.slug, choice))}>
        <Icon name={open ? "close" : "plus"} />
      </button>
    }>
      {open && (
        <div className="card-open">
          <OptionPicker piece={piece} choice={choice} onChange={setChoice} id={piece.slug} />
          <button type="button" className="btn solid wide" disabled={!!need} onClick={() => { add(piece.slug, choice); setOpen(false); }}>{need ? `Choose a ${need}` : `Add to bag, ${rupees(priceOf(piece, choice))}`}</button>
        </div>
      )}
    </PieceCard>
  );
}

export function StoreView({ slug }: { slug: string }) {
  const catalogue = useCatalogue();
  const { getStore, storePieces } = catalogue;
  const store = getStore(slug)!;
  const { kept } = useMemo(() => storeStories(store, catalogue, null), [store, catalogue]);
  const all = storePieces(slug);
  const { setToast } = useShop();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"pieces" | "gallery" | "about">("pieces");
  const [section, setSection] = useState("");
  const found = all.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const sections = [...new Set(all.map((p) => p.section))];
  const shown = sections.filter((s) => (!section || s === section) && found.some((p) => p.section === s));
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: store.name, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setToast("Link copied"); }
    } catch (e) { if ((e as Error).name !== "AbortError") setToast("Couldn’t share. Copy the link from the address bar.", true); }
  };
  return (
    <main className="wrap page">
      <div className="cover-photo">
        <img src={img(store.cover)} alt="" style={{ objectPosition: `50% ${store.coverAt ?? "50%"}` }} />
        <button type="button" className="round" aria-label="Back" onClick={() => (history.length > 1 ? history.back() : router.push("/?view=makers"))}><Icon name="left" /></button>
        <button type="button" className="round" aria-label={`Share ${store.name}`} onClick={share}><Icon name="share" /></button>
      </div>
      <div className="store-head">
        <StoryPhoto store={store} className="large" />
        <div><h1 className="big">{store.name}</h1><p className="lead">{store.does}, by {store.maker}</p></div>
        <Link href={`/messages?store=${slug}`} className="btn solid go"><Icon name="chat" />Message {store.maker.split(" ")[0]}</Link>
      </div>
      {kept.length > 0 && <HighlightRow highlights={kept} className="store-highlights" label={`${store.name} highlights`} />}
      <div className="tabs" role="group" aria-label="Store sections">
        {([["pieces", "Pieces", all.length], ["gallery", "Gallery", all.length], ["about", "About", 0]] as const).map(([id, name, n]) => (
          <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{name}{n > 0 && <small>{n}</small>}</button>
        ))}
      </div>
      {tab === "gallery" && <div className="gallery">{all.map((p) => <Link key={p.slug} href={`/pieces/${p.slug}`}><img src={img(p.image)} alt={p.alt} /></Link>)}</div>}
      {tab === "about" && <p className="about">{store.about}</p>}
      {tab === "pieces" && (
        <div className="store-body">
          <aside className="side">
            <label className="search small"><Icon name="search" /><input type="text" aria-label={`Search ${store.name}`} placeholder={`Search ${all.length} pieces`} value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <Slider as="div" whole className="shelf" role="group" aria-label="Shelf">
              {["", ...sections].map((s) => (
                <button type="button" key={s || "all"} aria-pressed={section === s} onClick={() => setSection(s)}>{s || "All pieces"}<span>{s ? all.filter((p) => p.section === s).length : all.length}</span></button>
              ))}
            </Slider>
          </aside>
          <div>
            {shown.length === 0 && <p className="muted">No pieces match “{q}” here.</p>}
            <Masonry tight>{shown.flatMap((s) => found.filter((p) => p.section === s)).map((p) => <StorePiece key={p.slug} piece={p} closed={store.closed} />)}</Masonry>
          </div>
          <aside className="sticky"><BagSummary store={store.name} /></aside>
        </div>
      )}
    </main>
  );
}
