"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { categories, img, imgSize, priceLead, rupees, type Piece } from "@/lib/data";
import { explorePieces, exploreTiles, foundTiles, occasions, prices } from "@/lib/explore";
import { ArtisanCard } from "./artisans";
import { useCatalogue } from "./catalogue";
import { ViewTabs, type View } from "./filters";
import { Masonry } from "./masonry";
import { Slider } from "./slider";
import { Icon, PieceCard, SaveButton } from "./ui";

// Like the home page, what is chosen lives in the address
function useExplore() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const get = (key: string) => params.get(key) ?? "";
  const go = (next: URLSearchParams) => { const s = next.toString(); router.push(s ? `${path}?${s}` : path, { scroll: false }); };
  const set = (key: string, value: string) => { const next = new URLSearchParams(params.toString()); if (value) next.set(key, value); else next.delete(key); go(next); };
  return { q: get("q"), category: get("category"), occasion: get("occasion"), price: get("price"), artist: get("artist"), view: get("view"), set, clear: () => go(new URLSearchParams()) };
}

const PieceTile = ({ piece }: { piece: Piece }) => (
  <article className="tile">
    <Link href={`/pieces/${piece.slug}`}>
      <img src={img(piece.image)} {...imgSize(piece)} alt={piece.alt} />
      <span className="tile-text"><b>{piece.name}</b><small>{priceLead(piece)}{rupees(piece.price)}</small></span>
    </Link>
    <SaveButton piece={piece} />
  </article>
);

const ArtistTile = ({ slug }: { slug: string }) => <article className="tile tile-artist"><ArtisanCard slug={slug} /></article>;

// A coloured block that leads to more: an occasion or a craft. It goes to href, or calls onPick.
function GroupTile({ name, line, tone, photos, href, onPick }: { name: string; line: string; tone: number; photos: Piece[]; href?: string; onPick?: () => void }) {
  const body = <><b>{name}</b><small>{line}</small><span>{photos.slice(0, 3).map((p) => <img key={p.slug} src={img(p.image)} alt="" />)}</span></>;
  return <article className="tile tile-occasion" data-tone={tone % 3}>{href ? <Link href={href}>{body}</Link> : <button type="button" onClick={onPick}>{body}</button>}</article>;
}
const OccasionTile = ({ id, tone, onPick }: { id: string; tone?: number; onPick?: () => void }) => {
  const { getPiece } = useCatalogue();
  const n = occasions.findIndex((o) => o.id === id), o = occasions[n];
  return <GroupTile name={o.name} line={o.line} tone={tone ?? n} photos={o.pieces.flatMap((slug) => getPiece(slug) ?? [])} {...(onPick ? { onPick } : { href: `/explore?occasion=${id}` })} />;
};
const CraftTile = ({ id, tone }: { id: string; tone: number }) => {
  const { findPieces } = useCatalogue();
  const n = categories.findIndex((c) => c.id === id), all = findPieces({ category: id });
  return <GroupTile name={categories[n].name} line={`${all.length} ${all.length === 1 ? "product" : "products"} in this craft`} tone={tone} photos={all} href={`/?category=${id}#shelves`} />;
};

/** What a search found, laid out like Explore: products with their makers, occasions and crafts in between. The order is in lib/explore.ts. */
export function FoundMix({ found, makers, ...rest }: { found: Piece[]; makers: string[]; craft?: string; occasion?: string; makerFirst?: boolean }) {
  let tone = 0; // each coloured block takes the next logo colour, so neighbours differ
  return (
    <Masonry key="mix">
      {foundTiles(found, makers, rest).map((t) =>
        "piece" in t ? <PieceTile key={t.piece.slug} piece={t.piece} />
        : "maker" in t ? <ArtistTile key={`maker-${t.maker}`} slug={t.maker} />
        : "craft" in t ? <CraftTile key={`craft-${t.craft}`} id={t.craft} tone={tone++} />
        : <OccasionTile key={`occasion-${t.occasion}`} id={t.occasion} tone={tone++} />)}
    </Masonry>
  );
}

export function ExploreView() {
  const { q, category, occasion, price, artist, view, set, clear } = useExplore();
  const catalogue = useCatalogue();
  const { getPiece } = catalogue;
  const filtered = !!(q || category || occasion || price || artist);
  const found = explorePieces(catalogue, { q, category, occasion, price, artist });
  // Words alone also find makers by name, even one with nothing on sale yet. With a filter on, it is whoever makes what is left.
  const searched = q ? catalogue.search(q) : null;
  const makers = !filtered ? catalogue.stores.map((s) => s.slug) : searched && !category && !occasion && !price && !artist ? searched.stores.map((s) => s.slug) : [...new Set(found.map((p) => p.store))];
  const show: View = view === "products" || view === "makers" ? view : "all";
  const none = show === "makers" ? !makers.length : show === "products" ? !found.length : !found.length && !makers.length;
  const picks = [
    { key: "category", label: "Craft", any: "All crafts", value: category, from: categories },
    { key: "price", label: "Price", any: "Any price", value: price, from: prices },
    { key: "artist", label: "Artist", any: "All artists", value: artist, from: catalogue.stores.map((s) => ({ id: s.slug, name: s.maker })) },
  ];
  const pickOccasion = (id: string) => { set("occasion", id); scrollTo(0, 0); };
  return (
    <main className="wrap page explore">
      <h1 className="big">{q ? `Results for “${q}”` : "Explore"}</h1>
      <div className="explore-view"><ViewTabs tabs={[{ id: "all", n: found.length + makers.length }, { id: "products", n: found.length }, { id: "makers", n: makers.length }]} show={show} onPick={(v) => set("view", v)} /></div>
      <div className="explore-bar">
        <Slider as="div" whole className="pills" role="group" aria-label="Occasion">
          {[{ id: "", name: "Everything" }, ...occasions].map((o) => <button type="button" key={o.id} aria-pressed={occasion === o.id} onClick={() => set("occasion", o.id)}>{o.name}</button>)}
        </Slider>
        <div className="explore-picks">
          {picks.map((p) => (
            <label className="sort pick" key={p.key} data-on={!!p.value}>
              <select aria-label={p.label} value={p.value} onChange={(e) => set(p.key, e.target.value)}><option value="">{p.any}</option>{p.from.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
              <Icon name="down" />
            </label>
          ))}
        </div>
      </div>
      {filtered && <p className="explore-count" role="status">{found.length} {found.length === 1 ? "product" : "products"}, {makers.length} {makers.length === 1 ? "maker" : "makers"}<button type="button" onClick={clear}>Clear all</button></p>}
      {none ? (
        <div className="empty"><Icon name="explore" /><h2>Nothing matches all of that</h2><p>Try taking one filter off, or start again.</p><button type="button" className="btn solid go" onClick={clear}>Show everything</button></div>
      ) : show === "makers" ? (
        <div className="stores">{makers.map((slug) => <ArtisanCard key={slug} slug={slug} />)}</div>
      ) : show === "products" ? (
        <Masonry key="products">{found.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry>
      ) : filtered ? (
        <FoundMix found={found} makers={makers} craft={category} occasion={occasion} makerFirst={!!artist || !!searched?.storeFirst} />
      ) : (
        <Masonry key="everything">
          {exploreTiles(catalogue).map((t) =>
            "piece" in t ? <PieceTile key={t.piece} piece={getPiece(t.piece)!} />
            : "artist" in t ? <ArtistTile key={`artist-${t.artist}`} slug={t.artist} />
            : <OccasionTile key={`occasion-${t.occasion}`} id={t.occasion} onPick={() => pickOccasion(t.occasion)} />)}
        </Masonry>
      )}
    </main>
  );
}
