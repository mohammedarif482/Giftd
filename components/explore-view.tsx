"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { categories, img, imgSize, priceLead, rupees, type Piece } from "@/lib/data";
import { explorePieces, exploreTiles, occasions, prices } from "@/lib/explore";
import { ArtisanCard } from "./artisans";
import { useCatalogue } from "./catalogue";
import { Masonry } from "./masonry";
import { Slider } from "./slider";
import { Icon, SaveButton } from "./ui";

// Like the home page, what is chosen lives in the address
function useExplore() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const get = (key: string) => params.get(key) ?? "";
  const go = (next: URLSearchParams) => { const s = next.toString(); router.push(s ? `${path}?${s}` : path, { scroll: false }); };
  const set = (key: string, value: string) => { const next = new URLSearchParams(params.toString()); if (value) next.set(key, value); else next.delete(key); go(next); };
  return { q: get("q"), category: get("category"), occasion: get("occasion"), price: get("price"), artist: get("artist"), set, clear: () => go(new URLSearchParams()) };
}

const PieceTile = ({ piece, big }: { piece: Piece; big?: boolean }) => (
  <article className="tile" data-big={big}>
    <Link href={`/pieces/${piece.slug}`}>
      <img src={img(piece.image)} {...imgSize(piece)} alt={piece.alt} />
      <span className="tile-text"><b>{piece.name}</b><small>{priceLead(piece)}{rupees(piece.price)}</small></span>
    </Link>
    <SaveButton piece={piece} />
  </article>
);

const ArtistTile = ({ slug }: { slug: string }) => <article className="tile tile-artist" data-big><ArtisanCard slug={slug} /></article>;

const OccasionTile = ({ id, onPick }: { id: string; onPick: () => void }) => {
  const { getPiece } = useCatalogue();
  const n = occasions.findIndex((o) => o.id === id), o = occasions[n];
  return (
    <article className="tile tile-occasion" data-tone={n % 3}>
      <button type="button" onClick={onPick}>
        <b>{o.name}</b><small>{o.line}</small>
        <span>{o.pieces.flatMap((slug) => getPiece(slug) ?? []).slice(0, 3).map((p) => <img key={p.slug} src={img(p.image)} alt="" />)}</span>
      </button>
    </article>
  );
};

export function ExploreView() {
  const { q, category, occasion, price, artist, set, clear } = useExplore();
  const catalogue = useCatalogue();
  const { getPiece, getStore } = catalogue;
  const filtered = !!(q || category || occasion || price || artist);
  const found = explorePieces(catalogue, { q, category, occasion, price, artist });
  const picks = [
    { key: "category", label: "Craft", any: "All crafts", value: category, from: categories },
    { key: "price", label: "Price", any: "Any price", value: price, from: prices },
    { key: "artist", label: "Artist", any: "All artists", value: artist, from: catalogue.stores.map((s) => ({ id: s.slug, name: s.maker })) },
  ];
  const pickOccasion = (id: string) => { set("occasion", id); scrollTo(0, 0); };
  return (
    <main className="wrap page explore">
      <h1 className="big">{q ? `Results for “${q}”` : "Explore"}</h1>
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
      {filtered && <p className="explore-count" role="status">{found.length} {found.length === 1 ? "piece" : "pieces"}<button type="button" onClick={clear}>Clear all</button></p>}
      {!filtered ? (
        <Masonry fill>
          {exploreTiles(catalogue).map((t) =>
            "piece" in t ? <PieceTile key={t.piece} piece={getPiece(t.piece)!} big={t.big} />
            : "artist" in t ? <ArtistTile key={`artist-${t.artist}`} slug={t.artist} />
            : <OccasionTile key={`occasion-${t.occasion}`} id={t.occasion} onPick={() => pickOccasion(t.occasion)} />)}
        </Masonry>
      ) : found.length ? (
        <Masonry key="found">{[...(artist && getStore(artist) ? [<ArtistTile key="artist" slug={artist} />] : []), ...found.map((p) => <PieceTile key={p.slug} piece={p} />)]}</Masonry>
      ) : (
        <div className="empty"><Icon name="explore" /><h2>Nothing matches all of that</h2><p>Try taking one filter off, or start again.</p><button type="button" className="btn solid go" onClick={clear}>Show everything</button></div>
      )}
    </main>
  );
}
