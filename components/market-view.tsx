"use client";
import { useRouter } from "next/navigation";
import { categories } from "@/lib/data";
import { ArtisanCard, FeaturedArtisans } from "./artisans";
import { useCatalogue } from "./catalogue";
import { CategoryTabs, SortPick, useMarket } from "./filters";
import { Hero } from "./hero";
import { Masonry } from "./masonry";
import { ShopByOccasion } from "./occasions";
import { ArtistSpotlight } from "./spotlight";
import { Icon, PieceCard } from "./ui";

export function MarketView() {
  const router = useRouter();
  const catalogue = useCatalogue();
  const { q, category, gift, sort, makers, set } = useMarket();
  const found = catalogue.findPieces({ q, category, gift, sort });
  const slugs = new Set(found.map((p) => p.store));
  const stores = catalogue.stores.filter((s) => slugs.has(s.slug));
  const title = q ? `Results for “${q}”` : categories.find((c) => c.id === category)?.name ?? "Everything handmade";

  return (
    <main>
      {/* The hero steps aside once there is a search to show results for */}
      {!q && <><Hero category={category} /><FeaturedArtisans /><ShopByOccasion /><ArtistSpotlight /><h2 className="wrap section-title">Trending</h2></>}
      <CategoryTabs />
      <div className="shelves" id="shelves"><div className="wrap page">
      <div className="bar">
        {q ? <h1>{title}</h1> : <h3>{title}</h3>}
        <div className="tools">
          <button type="button" className="btn line gift" aria-pressed={gift} onClick={() => set({ gift: gift ? "" : "1" })}><Icon name="gift" fill={gift} />Good as a gift</button>
          <SortPick />
        </div>
        <div className="seg" role="group" aria-label="Show">
          <button type="button" aria-pressed={!makers} onClick={() => set({ view: "" })}>Pieces <small>{found.length}</small></button>
          <button type="button" aria-pressed={makers} onClick={() => set({ view: "makers" })}>Makers <small>{stores.length}</small></button>
        </div>
      </div>

      {found.length === 0 ? (
        <div className="empty"><Icon name="search" /><h2>Nothing on the shelves for that yet</h2><p>Try fewer words, or message a maker and ask for it.</p><button type="button" className="btn solid go" onClick={() => router.push("/")}>Show everything</button></div>
      ) : makers ? (
        <div className="stores">
          {stores.map((s) => <ArtisanCard key={s.slug} slug={s.slug} />)}
        </div>
      ) : (
        <Masonry>{found.map((p) => <PieceCard key={p.slug} piece={p} />)}</Masonry>
      )}
      </div></div>
    </main>
  );
}
